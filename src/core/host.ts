// El anfitrión: guarda la sala y la partida, recibe las acciones y le manda a cada jugador su propia vista.
import { GAMES } from '../games';
import { assignLook, isLook } from '../lib/looks';
import { setGameClock } from './clock';
import { cleanName, ranks, store } from '../lib/util';
import type { ClientToHost, HostState, HostToClient, NetStatus, PlayerId, ViewMsg } from './types';
import { BUILD } from './version';

export const ROOM_MAX = 10;
/** Tope de un dibujo (caracteres del data URL): unos 15 KB. */
export const PIC_LIMIT = 16_000;

/** Lo que el anfitrión necesita de la red (en el modo prueba no hay red). */
export interface HostNetLike {
  send(pid: PlayerId, msg: HostToClient): boolean;
  kick(pid: PlayerId): void;
  stop(): void;
}

export class Host {
  H: HostState;
  readonly debug: boolean;
  status: NetStatus = 'connecting';
  private online = new Set<PlayerId>();
  private local = new Map<PlayerId, (m: HostToClient) => void>();
  private net: HostNetLike | null = null;

  /** Versión del anfitrión: los que se conectan tienen que tener la misma. */
  readonly build: number;
  /** Se llama si se quiso conectar alguien con una versión más nueva que la del anfitrión. */
  onNewerSeen: (() => void) | null = null;

  constructor(o: { code: string; hostId: PlayerId; saved?: HostState | null; debug?: boolean; build?: number }) {
    this.debug = !!o.debug;
    this.build = o.build ?? BUILD.at;
    this.H = o.saved ?? { v: 1, code: o.code, hostId: o.hostId, players: [], night: {}, phase: 'room', game: null, last: null };
    setGameClock(this.H.pausedTotal ?? 0, this.H.pause?.at ?? null);
  }

  private ticker: ReturnType<typeof setInterval> | undefined;
  /** Reloj para los juegos con plazos. Lo arranca la app; los tests llaman a tick() a mano. */
  startClock() { clearInterval(this.ticker); this.ticker = setInterval(() => this.tick(Date.now()), 500); }
  stopClock() { clearInterval(this.ticker); }
  tick(now: number) {
    const g = this.H.game; if (this.H.phase !== 'game' || !g || this.H.pause) return;
    const G = GAMES[g.id]; if (!G.tick) return;
    let changed = false;
    try { changed = G.tick(g.st, now - (this.H.pausedTotal ?? 0)); } catch (e) { console.error(e); }
    if (!changed) return;
    if (G.isDone(g.st) && !g.awarded) this.award();
    this.changed();
  }

  get code() { return this.H.code; }

  /** Un jugador que vive en este mismo celu (el anfitrión, o los falsos del modo prueba). */
  attachLocal(pid: PlayerId, fn: (m: HostToClient) => void) { this.local.set(pid, fn); }
  attachNet(net: HostNetLike) { this.net = net; }

  private out(pid: PlayerId, msg: HostToClient) {
    const f = this.local.get(pid);
    if (f) { f(msg); return; }
    this.net?.send(pid, msg);
  }

  receive(pid: PlayerId, m: ClientToHost) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      // Versiones distintas pueden no entenderse: no lo dejamos entrar y le decimos quién actualiza.
      if (m.v !== undefined && m.v !== this.build) {
        this.out(pid, { t: 'bye', why: 'version', hostV: this.build });
        this.net?.kick(pid);
        if (m.v > this.build) this.onNewerSeen?.();
        return;
      }
      if (m.pic !== undefined) this.setPic(pid, m.pic, false);
      this.join(pid, m.name, m.look);
      this.sendPics();
      return;
    }
    if (!this.H.players.some((p) => p.id === pid)) return;
    if (m.t === 'pic') { this.setPic(pid, m.pic, true); return; }
    if (m.t === 'look') return this.setLook(pid, m.look);
    if (m.t === 'act') return this.gameAct(pid, m.a);
    if (m.t === 'hub') return this.hubAct(pid, m);
  }

  private join(pid: PlayerId, name: string, look?: number) {
    const H = this.H;
    let nm = cleanName(name) || 'Jugador';
    let p = H.players.find((x) => x.id === pid);
    if (!p) {
      if (H.players.length >= ROOM_MAX) { this.out(pid, { t: 'bye', why: 'full' }); return; }
      p = { id: pid, name: nm };
      H.players.push(p);
      if (!(pid in H.night)) H.night[pid] = 0;
    }
    if (p.look === undefined || (isLook(look) && look !== p.look)) {
      p.look = assignLook(look, H.players.filter((x) => x.id !== pid && x.look !== undefined).map((x) => x.look!), H.players.indexOf(p));
    }
    const base = nm.slice(0, 13); let n = 2;
    while (H.players.some((x) => x.id !== pid && x.name.toLowerCase() === nm.toLowerCase())) nm = `${base} ${n++}`;
    p.name = nm;
    this.online.add(pid);
    this.changed();
  }

  drop(pid: PlayerId) { if (this.online.delete(pid)) this.changed(); }

  /** Dibujos de las fichas: viven en memoria (cada celu manda el suyo al entrar) y viajan aparte de las vistas. */
  private pics: Record<PlayerId, string> = {};
  private setPic(pid: PlayerId, pic: string | null, send: boolean) {
    if (pic === null) delete this.pics[pid];
    else if (typeof pic === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(pic) && pic.length <= PIC_LIMIT) this.pics[pid] = pic;
    else return;
    if (send) this.sendPics();
  }
  private sendPics() {
    const msg = { t: 'pics' as const, pics: { ...this.pics } };
    for (const p of this.H.players) if (this.local.has(p.id) || this.online.has(p.id)) this.out(p.id, msg);
  }

  private setLook(pid: PlayerId, look: number) {
    const p = this.H.players.find((x) => x.id === pid);
    if (!p || !isLook(look)) return;
    p.look = assignLook(look, this.H.players.filter((x) => x.id !== pid && x.look !== undefined).map((x) => x.look!), this.H.players.indexOf(p));
    this.changed();
  }

  private hubAct(pid: PlayerId, m: Extract<ClientToHost, { t: 'hub' }>) {
    const H = this.H;
    const isHost = pid === H.hostId;
    if (m.a === 'leave' && !isHost) {
      const playing = H.phase === 'game' && !!H.game?.players.includes(pid);
      if (!playing) H.players = H.players.filter((p) => p.id !== pid);
      this.online.delete(pid);
      this.net?.kick(pid);
      this.changed();
      return;
    }
    if (m.a === 'pause' || m.a === 'resume') return this.pauseAct(pid, m.a);
    if (m.a === 'mesa') {
      const p = H.players.find((x) => x.id === pid);
      if (!p || H.phase !== 'room') return;
      if (m.on) p.mesa = true; else delete p.mesa;
      this.changed();
      return;
    }
    if (!isHost) return;
    if (m.a === 'start' && H.phase === 'room') {
      const G = GAMES[m.game]; if (!G) return;
      const ids = H.players.filter((p) => this.online.has(p.id) && !p.mesa).map((p) => p.id);
      if (ids.length < G.min || ids.length > G.max || (G.counts && !G.counts.includes(ids.length))) return;
      H.game = { id: G.id, players: ids, st: G.create(ids, { debug: this.debug }), awarded: null };
      H.phase = 'game';
      this.changed();
    } else if (m.a === 'end' && H.phase === 'game' && H.game) {
      const G = GAMES[H.game.id];
      if (G.isDone(H.game.st) && !H.game.awarded) this.award();
      H.phase = 'room'; H.game = null;
      if (H.pause) this.pauseAct(pid, 'resume');
      this.changed();
    } else if (m.a === 'kick' && H.phase === 'room' && m.id !== H.hostId) {
      this.out(m.id, { t: 'bye', why: 'kicked' });
      H.players = H.players.filter((p) => p.id !== m.id);
      this.online.delete(m.id);
      this.net?.kick(m.id);
      this.changed();
    }
  }

  /** Pausa: se frenan los relojes y no se puede jugar hasta seguir. */
  private pauseAct(pid: PlayerId, a: 'pause' | 'resume') {
    const H = this.H;
    if (a === 'pause') {
      if (H.phase !== 'game' || !H.game || H.pause) return;
      H.pause = { at: Date.now(), by: pid };
    } else {
      if (!H.pause) return;
      H.pausedTotal = (H.pausedTotal ?? 0) + Date.now() - H.pause.at;
      H.pause = null;
    }
    setGameClock(H.pausedTotal ?? 0, H.pause?.at ?? null);
    this.changed();
  }

  private gameAct(pid: PlayerId, a: unknown) {
    const H = this.H;
    if (H.phase !== 'game' || !H.game || H.pause || !a || typeof a !== 'object') return;
    const g = H.game; const G = GAMES[g.id];
    const isHost = pid === H.hostId;
    if (!g.players.includes(pid) && !isHost) return;
    let changed = false;
    try { changed = G.act(g.st, pid, a, { isHost }); } catch (e) { console.error(e); }
    if (!changed) return;
    if (G.isDone(g.st) && !g.awarded) this.award();
    this.changed();
  }

  /** Puntos de la noche: 3 al primero, 2 al segundo, 1 al tercero (los empatados reciben lo mismo). */
  private award() {
    const g = this.H.game; if (!g) return;
    const res = GAMES[g.id].results(g.st);
    const rk = ranks(res);
    const pts: Record<PlayerId, number> = {};
    res.forEach((r, i) => { pts[r.id] = rk[i] <= 3 ? 4 - rk[i] : 0; });
    for (const id in pts) this.H.night[id] = (this.H.night[id] ?? 0) + pts[id];
    g.awarded = pts;
    this.H.last = { game: g.id, results: res.map((r, i) => ({ id: r.id, score: r.score, rank: rk[i], night: pts[r.id] })) };
  }

  view(pid: PlayerId): ViewMsg {
    const H = this.H; const g = H.game; const G = g ? GAMES[g.id] : null;
    const inGame = !!(g && g.players.includes(pid));
    const mesa = !!H.players.find((p) => p.id === pid)?.mesa;
    let gv: unknown = null;
    if (g && G && inGame) { try { gv = G.view(g.st, pid, { isHost: pid === H.hostId }); } catch (e) { console.error(e); } }
    // La mesa ve lo que vería alguien de afuera: nunca lo secreto de un jugador.
    else if (g && G && mesa && G.Board) { try { gv = G.view(g.st, pid, { isHost: false }); } catch (e) { console.error(e); } }
    return {
      t: 'view',
      me: pid,
      room: {
        code: H.code, hostId: H.hostId, phase: H.phase, debug: this.debug,
        players: H.players.map((p, i) => ({ id: p.id, name: p.name, look: p.look ?? assignLook(undefined, [], i), online: this.online.has(p.id), inGame: !!g?.players.includes(p.id), mesa: !!p.mesa })),
        night: H.night, last: H.last, gameId: g ? g.id : null, paused: H.pause ? { by: H.pause.by } : null,
      },
      game: gv,
      awarded: g?.awarded ?? null,
    };
  }

  /** Guarda (para recuperar si el anfitrión recarga) y le manda a cada uno su vista. */
  changed() {
    if (!this.debug) store.set('host', { at: Date.now(), H: this.H });
    for (const p of this.H.players) {
      if (this.local.has(p.id) || this.online.has(p.id)) this.out(p.id, this.view(p.id));
    }
  }

  debugInfo() {
    const g = this.H.game; if (!g) return null;
    return GAMES[g.id].debug?.(g.st) ?? null;
  }

  close() {
    this.stopClock();
    for (const p of this.H.players) if (p.id !== this.H.hostId) this.out(p.id, { t: 'bye', why: 'closed' });
    const net = this.net; this.net = null;
    if (net) setTimeout(() => net.stop(), 400);
    if (!this.debug) store.del('host');
  }
}
